import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-data-and-routing/n8n-workflow-branches-and-merges": {
    summary:
      "Real requests are not all alike, so a workflow needs to send them down different paths. The If node splits items into true and false, and the Switch node sends them to one of many outputs. The Merge node later joins branches back together, ideally on a key you choose.",
    analogy: "A branch is a sorting desk in a post room: letters go to different trays, and a merge is a clerk matching each letter with its parcel by reference number.",
    visuals: [
      {
        type: "tree",
        title: "Routing booking requests",
        root: "Incoming requests",
        children: [
          { label: "Switch on service", children: ["Haircut", "Colour", "Consultation"] },
          { label: "Fallback", children: ["Unsupported service", "Send to review list"] },
          { label: "If email missing", children: ["Reject with reason"] },
        ],
      },
    ],
    keyPoints: [
      "If has two outputs, true and false. Switch has one output per rule and an optional fallback for everything else.",
      "Always give unsupported requests their own path, so nothing silently disappears.",
      "A branch with no items does not run its following nodes. Test this case on purpose.",
      "Merge by matching fields joins records that share a key such as request_id. Merging by position is fragile.",
      "After a merge, count the items and check for missing or duplicated records.",
    ],
    terms: [
      { term: "If", meaning: "A node that sends each item to a true or false output." },
      { term: "Switch", meaning: "A node that sends each item to one of several outputs based on rules." },
      { term: "Fallback output", meaning: "The Switch output for items that match no rule." },
      { term: "Merge", meaning: "A node that combines two input streams into one." },
      { term: "Join key", meaning: "A field both inputs share, used to pair up records." },
    ],
    example: {
      lang: "text",
      caption: "Switch rules for a salon request. Rules are checked in order.",
      code: "Switch (mode: Rules)\n  Output 0: {{ $json.service }} equals haircut\n  Output 1: {{ $json.service }} equals colour\n  Output 2: {{ $json.service }} equals consultation\n  Fallback: Extra output -> Unsupported path\n\nMerge (mode: Combine, by matching fields)\n  Input 1 field: request_id\n  Input 2 field: request_id\n  Output type: Keep matches",
    },
    pitfalls: [
      "No fallback on a Switch, so unknown services vanish with no trace.",
      "Merging by position after one branch dropped an item, which pairs the wrong records.",
      "Never testing an empty branch and assuming the next node still produces output.",
    ],
    check: [
      { q: "When would you pick Switch over If?", a: "When there are more than two outcomes, such as one path per service type." },
      { q: "Why merge by a key instead of position?", a: "Position breaks as soon as a branch has a different number of items; a key always pairs the right records." },
      { q: "What should you check after a merge?", a: "That the item count is what you expect and no record is missing or doubled." },
    ],
  },

  "n8n-data-and-routing/n8n-workflow-iteration-and-batches": {
    summary:
      "Most n8n nodes already loop for you, running once per item. When you need to take items in small groups, for example to be gentle on an API, you use Loop Over Items. To read an API that returns many pages, use the pagination option on the HTTP Request node, and add a wait if the service limits how fast you may call it.",
    visuals: [
      {
        type: "cycle",
        title: "One Loop Over Items cycle",
        steps: [
          { label: "Take a batch", detail: "For example 10 items" },
          { label: "Process the batch", detail: "Call the API or transform" },
          { label: "Wait", detail: "Pause to respect the rate limit" },
          { label: "Return to the loop", detail: "Ask for the next batch" },
        ],
      },
      {
        type: "compare",
        title: "Which tool for which job",
        columns: [
          { title: "Built-in per-item run", points: ["Default for most nodes", "No extra node needed", "Good for light work"] },
          { title: "Loop Over Items", points: ["Fixed batch size", "Has loop and done outputs", "Lets you pause between batches"] },
          { title: "HTTP Pagination", points: ["Follows next pages of one API", "Stops on a condition", "Limits the page count"] },
        ],
      },
    ],
    keyPoints: [
      "Do not add a loop when a node can already handle every item itself.",
      "Loop Over Items has a loop output that feeds the batch back and a done output that fires when all batches are finished.",
      "HTTP Request pagination can follow a next URL or a page number. Always set a maximum number of pages.",
      "A Wait node or the HTTP Request batching options (batch size and interval) keep you under a rate limit.",
      "Prove completeness: the number of items in should equal handled plus failed plus skipped.",
    ],
    terms: [
      { term: "Batch", meaning: "A small group of items handled together." },
      { term: "Pagination", meaning: "An API returning a long list in pages, one page per call." },
      { term: "Rate limit", meaning: "A cap on how many requests a service allows in a time window." },
      { term: "Done output", meaning: "The Loop Over Items output that runs once after the last batch." },
      { term: "Wait node", meaning: "A node that pauses the workflow for a set time." },
    ],
    example: {
      lang: "text",
      caption: "A bounded batch run over 45 synthetic requests.",
      code: "Loop Over Items\n  Batch size: 10        -> 5 batches (10,10,10,10,5)\n  loop output  -> HTTP Request -> Wait 2 seconds -> back to loop\n  done output  -> Code: compare counts\n\nCount check\n  items in:   45\n  succeeded:  43\n  failed:      2\n  total 45 = 45  ->  every item accounted for",
    },
    pitfalls: [
      "Pagination with no stop condition or page limit, which can run forever on a buggy API.",
      "Forgetting to connect the loop back to Loop Over Items, so only the first batch runs.",
      "Treating a green run as proof. A run can succeed while skipping items.",
    ],
    check: [
      { q: "When do you not need Loop Over Items?", a: "When the node already runs once per item and the API can handle the load." },
      { q: "How do you stay inside a rate limit?", a: "Use small batches with a Wait node or the HTTP Request batch interval." },
      { q: "How do you prove all items were handled?", a: "Compare input count with succeeded, failed and skipped counts." },
    ],
  },

  "n8n-data-and-routing/n8n-export-import-fixtures": {
    summary:
      "A workflow can be exported as a JSON file and imported into another n8n. This lets you keep workflows in Git, share them and rebuild a lab from scratch. Before sharing, remove secrets and real data, and remember that credentials are not carried across: you reconnect them after import.",
    visuals: [
      {
        type: "sequence",
        title: "Moving a workflow to a clean lab",
        actors: ["Source lab", "Git repository", "Clean lab"],
        messages: [
          { from: 0, to: 0, label: "Check n8n version and clean the data" },
          { from: 0, to: 1, label: "Export workflow JSON and sample input" },
          { from: 1, to: 2, label: "Clone and import the file" },
          { from: 2, to: 2, label: "Reconnect credentials" },
          { from: 2, to: 2, label: "Run with the sample input" },
        ],
      },
    ],
    keyPoints: [
      "Export from the workflow menu with Download, or use the n8n command line export:workflow command.",
      "The JSON names the credentials a node used but does not contain the secret values. You attach credentials again after import.",
      "Import into the same or a newer n8n version. Older versions may not know newer node versions.",
      "Search the file before sharing: real emails, webhook URLs, tokens pasted into parameters or pinned real data.",
      "Ship a small sample input next to the export and keep both in Git, so anyone can repeat your test.",
    ],
    terms: [
      { term: "Export", meaning: "Saving a workflow as a JSON file." },
      { term: "Import", meaning: "Loading a workflow file into an n8n instance." },
      { term: "Sanitise", meaning: "Remove secrets and real personal data from a file before sharing." },
      { term: "Pinned data", meaning: "Saved node output that is stored inside the export, so check it for real data." },
      { term: "Credential mapping", meaning: "Choosing which local credential each imported node should use." },
    ],
    example: {
      lang: "bash",
      caption: "Export and import with the n8n command line inside the lab container, then scan for leftovers.",
      code: "docker exec n8n-lab n8n export:workflow --all --output=/home/node/.n8n/out.json\ndocker cp n8n-lab:/home/node/.n8n/out.json ./workflows/appointments.json\ngrep -n -i -E \"token|secret|apikey|@[a-z0-9.-]+\\.[a-z]+\" workflows/appointments.json\n\n# in the clean lab\ndocker cp ./workflows/appointments.json n8n-clean:/home/node/.n8n/in.json\ndocker exec n8n-clean n8n import:workflow --input=/home/node/.n8n/in.json",
    },
    pitfalls: [
      "Committing an export with pinned real customer data inside it.",
      "Importing and activating a workflow before the credentials are reconnected.",
      "Assuming a file from a newer n8n will open in an older one.",
    ],
    check: [
      { q: "Does an exported workflow contain credential secrets?", a: "No. It names the credentials, and you reconnect them in the new instance." },
      { q: "What should you scan for before sharing an export?", a: "Tokens, real email addresses, webhook URLs and pinned data that came from real records." },
      { q: "Why keep sample input next to the export?", a: "So anyone who imports the workflow can run it and get the same result." },
    ],
  },
};

export default explainers;
