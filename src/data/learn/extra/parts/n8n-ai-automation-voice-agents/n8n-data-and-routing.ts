import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-data-and-routing/n8n-workflow-branches-and-merges": {
    plain: [
      "Not every request should be treated the same way. A haircut booking, a colour booking and a request for something the salon does not offer all need different handling. In n8n you split the flow into branches, and each branch handles one kind of item.",
      "The If node asks a yes or no question about each item and sends it to the true or false output. The Switch node is for more than two outcomes. It has a rule for each output, and a fallback output for anything that matches no rule. That fallback is where unsupported requests belong.",
      "Sometimes a branch gets no items at all. The nodes after it then do not run. That is fine, but you must test it, because a workflow that works with data may behave oddly with none.",
      "Later you may want to bring data back together, for example a request and the matching availability result. The Merge node does this. Joining on a shared field, like request_id, pairs the right records. Joining by position only works when both sides stay in step, which they often do not.",
    ],
    deepDive: [
      {
        heading: "If versus Switch",
        body: "Use If for a single yes or no. Use Switch when there are several named outcomes. In Rules mode, each rule has conditions and an output. By default an item goes to the first rule that matches. There is an option to send it to all matching outputs instead, which is useful when one item needs more than one follow-up.\n\nA Switch can also run in Expression mode, where one expression returns the number of the output. Rules mode is easier to read and review, so prefer it unless the logic is truly dynamic. Always turn on the fallback output and connect it to something visible.",
        bullets: ["If: true and false outputs", "Switch Rules mode: one output per rule", "Option to send to all matching outputs", "Fallback output for unmatched items"],
      },
      {
        heading: "Give unsupported requests a path",
        body: "If an item matches no rule and there is no fallback, it simply goes nowhere, and nobody knows. That is the worst kind of failure: silent. Connect the fallback to a node that records the request, for example a data table or a list for a person to review.\n\nA good habit is to name the path honestly, for example Unsupported service, and to count it in your checks. A run that received 10 items and handled 8 supported, 1 unsupported and 1 rejected is easy to reason about.",
        visual: {
          type: "flow",
          title: "A path for the unexpected",
          steps: [
            { label: "Switch", detail: "No rule matches" },
            { label: "Fallback output", detail: "Never left unconnected" },
            { label: "Record request", detail: "Store with reason: unsupported service" },
            { label: "Review list", detail: "A person decides what to do" },
          ],
        },
      },
      {
        heading: "Testing an empty branch",
        body: "When no item takes a branch, n8n does not run the nodes that follow it. A common surprise is a node after a Merge that expects data from both sides. To test, make an input where every item goes the same way and watch the execution. Nodes that did not run show no data.\n\nIf a later step must always run, such as a summary, put it after a point where data always exists, or use the node setting Always Output Data where it makes sense. Use that setting carefully: it creates an empty item, which can look like a real record.",
        bullets: ["Make test input that skips a branch", "Unrun nodes show no data", "Always Output Data adds an empty item", "Never treat an empty item as a real record"],
      },
      {
        heading: "Merge on an explicit key",
        body: "The Merge node has several modes. Append puts one list after the other. Combine can join by matching fields, by position, or in all possible combinations. Choose Output Data From to decide whether to keep matches only, or keep unmatched records from one or both sides.\n\nWith matching fields, you name the key on each side, for example request_id. Records with the same value are joined. Duplicate keys on one side produce more rows, so check for them. After the merge, count the output and look for empty fields, which mark records that found no partner.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Merge modes at a glance",
        columns: [
          { title: "Append", points: ["Puts lists end to end", "No matching needed", "Output = sum of inputs"] },
          { title: "Combine by matching fields", points: ["Joins on a key such as request_id", "Choose matches only or keep unmatched", "Watch for duplicate keys"] },
          { title: "Combine by position", points: ["Pairs item 1 with item 1", "Needs equal order and count", "Fragile when a branch drops items"] },
        ],
      },
    ],
    examples: [
      {
        title: "Route three requests and an unsupported one",
        explanation:
          "Four synthetic requests arrive: haircut, colour, consultation and massage. The Switch has rules for the first three, and the fallback catches massage. Expect output counts of 1, 1, 1 and 1. If you remove the fallback, the massage request disappears, and the total handled is 3 of 4.",
        code: {
          lang: "text",
          code: "Input: haircut, colour, consultation, massage\nSwitch rules: haircut -> 0, colour -> 1, consultation -> 2\nFallback -> Unsupported path\nCounts: 1 + 1 + 1 + 1 = 4 of 4",
        },
      },
      {
        title: "Merge requests with availability by request_id",
        explanation:
          "One branch holds requests, another holds availability results keyed by request_id. Merge them by matching fields and keep matches only. Then compare counts: 4 requests in and 3 merged rows tells you one request had no availability result and needs attention.",
        code: {
          lang: "text",
          code: "Merge: Combine > Matching fields\n  Input 1: request_id   Input 2: request_id\n  Output: Keep matches\nCheck: requests 4, availability 3, merged 3 -> 1 unmatched, inspect it",
        },
      },
    ],
    cheatSheet: [
      "If = two outputs. Switch = one output per rule plus a fallback.",
      "Connect the Switch fallback to something visible.",
      "Nodes after an empty branch do not run.",
      "Merge by matching fields uses an explicit key; avoid position unless orders are certain.",
      "Check counts after every merge: in, out and unmatched.",
      "Duplicate keys on one side multiply output rows.",
      "Always Output Data creates an empty item; use with care.",
    ],
    quiz: [
      {
        q: "Which node fits a request that can be haircut, colour or consultation?",
        options: ["Switch", "If", "Wait", "Filter only"],
        answer: 0,
        why: "Switch gives one output per outcome, while If has just true and false.",
      },
      {
        q: "A Switch has no fallback and an unknown service arrives. What happens?",
        options: ["n8n stops with an error", "It goes to the first output", "It is retried automatically", "It goes nowhere and nobody is told"],
        answer: 3,
        why: "An unmatched item has no output to follow, so it silently disappears without a fallback.",
      },
      {
        q: "Why is merging by a key safer than by position?",
        options: ["It is faster", "It pairs records correctly even if the lists differ in order or length", "It deletes duplicates", "It works without any input"],
        answer: 1,
        why: "A shared key identifies the right partner, while position assumes both lists stayed aligned.",
      },
      {
        q: "A summary node after a branch never runs in one test. What is the most likely reason?",
        options: ["The workflow is not saved", "Pinned data is missing", "The branch before it received no items", "The time zone is wrong"],
        answer: 2,
        why: "Nodes following an empty branch do not run because they receive no input.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add an If node that sends requests with a non-empty email to true and the rest to false.",
        hint: "Use the condition String, is not empty.",
        solution: "If: {{ $json.email }} is not empty\ntrue -> continue\nfalse -> Reject path",
      },
      {
        level: "medium",
        task: "Build a Switch for haircut, colour and consultation with a fallback, and test with a massage request.",
        hint: "Turn on the fallback output in the Switch options.",
        solution: "Rules: service equals haircut / colour / consultation\nOptions: Fallback Output = Extra Output\nExtra output -> Edit Fields reason = unsupported service\nTest: 4 in, outputs 1+1+1+1.",
      },
      {
        level: "hard",
        task: "Merge requests with availability on request_id, keep unmatched requests, and report which requests have no availability.",
        hint: "Choose the option that keeps unmatched items from the requests side, then filter for an empty availability field.",
        solution: "Merge > Combine > Matching fields, request_id both sides\nOutput: Keep non-matches / enrich Input 1\nFilter: {{ $json.available }} is empty\nResult: the requests with no availability result, sent to a review list.",
      },
    ],
    faq: [
      { q: "What is the difference between Filter and If?", a: "Filter keeps matching items and drops the rest. If sends matching items one way and the others another way, so nothing is lost." },
      { q: "Why does my Merge output look doubled?", a: "A key probably appears more than once on one side, so each match creates a row. Remove duplicates first or choose a unique key." },
      { q: "Can one item go to two Switch outputs?", a: "Yes, if you enable the option to send data to all matching outputs." },
    ],
  },

  "n8n-data-and-routing/n8n-workflow-iteration-and-batches": {
    plain: [
      "Most n8n nodes already work through every item for you. If 20 requests arrive and you add an HTTP Request node, it makes 20 calls. You do not need to build a loop for that. Extra loops are only for special cases.",
      "One special case is a batch: a small group of items. Services often limit how many calls you can make per second or per minute. The Loop Over Items node splits your list into batches of a size you choose, so you can handle a few at a time and pause between them.",
      "Another case is pagination. Some APIs return a long list one page at a time and tell you where the next page is. The HTTP Request node can follow these links for you. Always set a limit so a mistake cannot loop forever.",
      "The most important step is checking the result. After the run, count what came in, what succeeded, what failed and what was skipped. If these numbers add up, you can trust the run. If they do not, something was lost.",
    ],
    deepDive: [
      {
        heading: "When n8n already loops for you",
        body: "n8n nodes run once for each item they receive. A Filter, Edit Fields, If or HTTP Request node all handle the whole list without any loop. Adding Loop Over Items around such nodes just makes the workflow harder to read.\n\nReach for a loop when you must control the pace or the group size, when each step depends on the one before, or when an API takes only a limited number of records per call. If none of that applies, leave it out.",
        bullets: ["Normal nodes handle every item", "Loop Over Items is for pace and group size", "Do not add loops by habit"],
      },
      {
        heading: "Loop Over Items in practice",
        body: "Set a batch size, for example 10. The node has two outputs. The loop output sends one batch at a time into the nodes you connect. When those nodes finish, you connect the last one back to the input of Loop Over Items so the next batch starts. When there are no batches left, the done output runs once with the combined results.\n\nThe most common mistake is forgetting to connect the end of the chain back to the loop node. Then only the first batch is processed and the done output never fires.",
        visual: {
          type: "sequence",
          title: "Three batches over 25 items",
          actors: ["Loop Over Items", "HTTP Request", "Wait"],
          messages: [
            { from: 0, to: 1, label: "Batch 1: items 1 to 10" },
            { from: 1, to: 2, label: "Calls done" },
            { from: 2, to: 0, label: "Pause ends, ask for next" },
            { from: 0, to: 1, label: "Batch 2: items 11 to 20" },
            { from: 1, to: 2, label: "Calls done" },
            { from: 2, to: 0, label: "Pause ends, ask for next" },
            { from: 0, to: 1, label: "Batch 3: items 21 to 25" },
          ],
        },
      },
      {
        heading: "Paginating an HTTP API",
        body: "Open the HTTP Request node options and add Pagination. You choose how the next request is built. Often the response contains a next URL, or you increase a page number. You also set a condition for when to stop, such as the response being empty, and a maximum number of requests.\n\nTest pagination against a fixture with a known number of pages, for example 3 pages of 5 records, and confirm the output has 15 items. Then break it on purpose, for example by returning the same page forever, and check that your maximum stops the loop.",
        bullets: ["Next URL or page number", "A stop condition", "A maximum number of requests", "Test with a fixture of known size"],
      },
      {
        heading: "Rate limits and bounded waits",
        body: "A rate limit is a rule such as 60 requests per minute. If you go over, the service replies with an error, often status 429 Too Many Requests. Stay under it by processing small batches and waiting between them. The Wait node pauses for a time you set. The HTTP Request node also has a batching option with batch size and batch interval, which does the same job inside one node.\n\nBounded means the wait has a fixed, known length. Calculate it: 10 calls per batch and a limit of 60 per minute means at most 6 batches a minute, so wait at least 10 seconds.",
      },
      {
        heading: "Prove every item was handled",
        body: "Add a counting step after the loop. Record how many items entered, how many succeeded, how many failed and how many were skipped on purpose. The four numbers should add up. When they do not, an item has been lost somewhere.\n\nAlso keep a list of the identifiers of the failed items, so you can retry exactly those and nothing else.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Pagination with a safety limit",
        steps: [
          { label: "Request page 1", detail: "Fixture returns 5 records" },
          { label: "Read next link", detail: "Or increase the page number" },
          { label: "Check stop rule", detail: "Empty page or page limit reached" },
          { label: "Collect all records", detail: "Output is one item per record" },
        ],
      },
    ],
    examples: [
      {
        title: "Send 45 requests in batches of 10",
        explanation:
          "A limit allows 60 calls a minute. With batches of 10 and a 12 second wait, you make at most 50 calls a minute. Expect five batches: 10, 10, 10, 10 and 5. After the done output, a Code node compares counts and flags any gap.",
        code: {
          lang: "javascript",
          code: "// Code node on the done output (Run Once for All Items)\nconst total = $('Requests').all().length;\nconst done = $input.all().length;\nreturn [{ json: { total, done, missing: total - done } }];",
        },
      },
      {
        title: "Paginate a fixture with three pages",
        explanation:
          "The fixture returns 5 records per page with a next link, and the last page has none. Set pagination to use the next link and stop when it is empty, with a maximum of 10 requests. Expect 15 output items. Change the fixture to loop forever and confirm the run stops at 10 requests.",
        code: {
          lang: "text",
          code: "HTTP Request > Options > Pagination\n  Mode: Response Contains Next URL\n  Next URL: {{ $response.body.next }}\n  Complete when: {{ $response.body.next }} is empty\n  Max Requests: 10",
        },
      },
    ],
    cheatSheet: [
      "Most nodes already run once per item. Do not add a loop by habit.",
      "Loop Over Items: loop output feeds the batch, done output fires at the end.",
      "Connect the end of the chain back to Loop Over Items.",
      "HTTP Request pagination needs a stop rule and a max request count.",
      "429 means too many requests: slow down and retry later.",
      "Wait time = batch size divided by allowed rate.",
      "Always check in = succeeded + failed + skipped.",
    ],
    quiz: [
      {
        q: "20 items reach an HTTP Request node with no loop. How many calls does it make?",
        options: ["One", "Twenty, one per item", "Zero until activated", "Two"],
        answer: 1,
        why: "n8n nodes run once per item by default.",
      },
      {
        q: "Only the first batch of a Loop Over Items run is processed. What is the usual mistake?",
        options: ["The batch size is too large", "The time zone is wrong", "The last node is not connected back to the loop", "The done output is connected"],
        answer: 2,
        why: "The loop needs the chain connected back to ask for the next batch.",
      },
      {
        q: "A service allows 60 calls a minute. Which plan stays safely inside it?",
        options: ["50 calls at once", "Batches of 10 with a pause of at least 10 seconds", "Batches of 10 with no pause", "Retry every failure instantly"],
        answer: 1,
        why: "Batches of 10 with 10 seconds between them make at most 60 calls in a minute.",
      },
      {
        q: "What guards against a paginated API that never ends?",
        options: ["A bigger batch size", "More credentials", "A maximum number of requests", "Pinned data"],
        answer: 2,
        why: "A hard limit on requests stops a loop caused by a buggy or hostile API.",
      },
      {
        q: "After a run, input 45, succeeded 43, failed 1, skipped 0. What does this tell you?",
        options: ["All good", "One item is unaccounted for", "Two items are duplicated", "The batch size was wrong"],
        answer: 1,
        why: "43 plus 1 is 44, so one item was lost and must be found.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create 25 synthetic items and split them into batches of 10 with Loop Over Items. How many batches run?",
        hint: "Divide 25 by 10 and round up.",
        solution: "Batches: 10, 10, 5 = 3 batches.\nConnect the last node back to Loop Over Items; done output runs once at the end.",
      },
      {
        level: "medium",
        task: "Add a 5 second Wait inside the loop and compute the total waiting time for 25 items.",
        hint: "Waiting happens once per batch.",
        solution: "3 batches x 5 seconds = 15 seconds of waiting.\nThe execution time should be at least 15 seconds.",
      },
      {
        level: "hard",
        task: "Paginate a fixture with 3 pages of 5 records, add a maximum of 10 requests, and add a count check that fails the run if the total is not 15.",
        hint: "A Code node after the HTTP Request can throw an error when the count is wrong.",
        solution: "HTTP Request pagination: next URL, Max Requests 10\nCode node:\nif ($input.all().length !== 15) {\n  throw new Error('Expected 15 records');\n}\nreturn $input.all();",
      },
    ],
    faq: [
      { q: "Is Loop Over Items the same as Split in Batches?", a: "Yes. It was formerly called Split in Batches, and older docs and exports may still use that name." },
      { q: "What does a 429 status mean?", a: "The service says you sent too many requests. Slow down, wait and try again." },
      { q: "Do I need a loop to process every item?", a: "No. Most nodes already run once per item. Use a loop only to control batch size or pace." },
      { q: "How do I retry only the failed items?", a: "Keep their identifiers in the count step and feed just those back in on a second run." },
    ],
  },

  "n8n-data-and-routing/n8n-export-import-fixtures": {
    plain: [
      "Once you have built a workflow, you will want to keep a copy, share it, or rebuild your lab from scratch. n8n can export a workflow as a JSON file. JSON is a plain text format that describes the nodes, their settings and how they connect.",
      "An exported file is not the whole story. It names the credentials a node used, but it does not hold the secret values. After you import the file into another n8n, you connect new credentials to each node. This is a safety feature, and it also means a fresh lab needs a little set-up.",
      "Before you share a file, read it. Real email addresses, webhook URLs, tokens pasted into settings or pinned data copied from real records can hide inside. Search for them and remove them. This is called sanitising.",
      "Keep the export in Git, with a small sample input beside it. Anyone can then import the workflow, load the sample and check they get the same result. Also note the n8n version you used, because older versions may not open files made by newer ones.",
    ],
    deepDive: [
      {
        heading: "Ways to export and import",
        body: "In the editor, open the workflow menu and choose Download to save a JSON file. To import, use Import from File or Import from URL, or paste the JSON onto the canvas. You can also copy selected nodes with Ctrl+C and paste them into another workflow.\n\nFor many workflows, or for scripts, use the command line inside the container: n8n export:workflow --all --output=file.json and n8n import:workflow --input=file.json. The command line is handy for backups and for rebuilding a clean lab in one step. Check the docs for the flags your pinned release supports.",
        bullets: ["Editor: Download and Import from File", "Copy and paste nodes between workflows", "CLI: export:workflow and import:workflow", "Check flags in the docs for your version"],
      },
      {
        heading: "Version compatibility",
        body: "Nodes have their own version numbers, and n8n itself changes. A workflow exported from a newer release may use a node version an older release does not have. The older n8n may refuse to open it or show a node as unknown. Importing into the same or a newer release is the safe direction.\n\nThat is why you record the pinned n8n tag with each export, for example in the file name or the README. When you upgrade, import your fixtures into a clean lab on the new tag and run the sample input to prove they still work.",
        visual: {
          type: "compare",
          title: "Which direction is safe",
          columns: [
            { title: "Same release", points: ["Best case", "Nodes and settings match", "Use for team labs"] },
            { title: "Older to newer", points: ["Usually fine", "n8n can update node versions", "Run the sample input to confirm"] },
            { title: "Newer to older", points: ["May fail or show unknown nodes", "Missing node versions", "Avoid or upgrade the target"] },
          ],
        },
      },
      {
        heading: "Sanitise before you share",
        body: "Treat an export like source code that will be read by strangers. Search the file for strings that look like secrets: token, secret, apikey, password and Authorization. Look for real email addresses, phone numbers and your own domain names. Check URLs, because a webhook path can act as a secret.\n\nPay special attention to pinned data. Pins are stored inside the workflow JSON, so a pin made while testing with a real record exports that record. Unpin and replace it with synthetic data before exporting. Also make sure you did not paste a key into an HTTP Request header parameter instead of using a credential.",
        bullets: ["Search for token, secret, apikey, password", "Look for real emails and domains", "Unpin real data before export", "Use credentials, not header values"],
      },
      {
        heading: "Sample inputs and credential reconnection",
        body: "Ship a small file of synthetic input with each export, such as requests.json with five invented requests, two of them incomplete. State the expected result in the README: 5 in, 3 kept, 3 accepted by the fixture.\n\nAfter import, open each node that shows a credential warning and pick or create the local credential. Use placeholders in a lab. Then run with the sample input and compare to the expected result. Do not activate triggers until this passes, or a webhook or schedule might start doing real work.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Pre-share checklist",
        steps: [
          { label: "Unpin real data", detail: "Replace with synthetic records" },
          { label: "Export JSON", detail: "Record the n8n version" },
          { label: "Search for secrets", detail: "token, secret, apikey, emails" },
          { label: "Add sample input", detail: "With the expected result" },
          { label: "Commit to Git", detail: "Review the diff first" },
        ],
      },
    ],
    examples: [
      {
        title: "Rebuild a clean lab from Git",
        explanation:
          "You have a repository with workflows/appointments.json and data/requests.json. Start a second container on the same pinned tag, import the file, reconnect the placeholder credential and run. Evidence to expect: 5 items in, 3 after the Filter and 3 responses with status 200 from the fixture.",
        code: {
          lang: "bash",
          code: "docker run -d --name n8n-clean -p 5680:5678 docker.n8n.io/n8nio/n8n:<version>\ndocker cp workflows/appointments.json n8n-clean:/tmp/in.json\ndocker exec n8n-clean n8n import:workflow --input=/tmp/in.json\n# open http://localhost:5680, reconnect credentials, run with requests.json\n# cleanup: docker rm -f n8n-clean",
        },
      },
      {
        title: "Find a leaked value before committing",
        explanation:
          "A search of the export finds a long string next to the word Authorization. It came from a header typed directly into an HTTP Request node. Fix it by creating a credential, selecting it in the node, exporting again and confirming that the search finds nothing. Rotate the leaked value too, since it was in the file.",
        code: {
          lang: "bash",
          code: "grep -n -i -E \"authorization|token|secret|apikey|password\" workflows/appointments.json\n# fix in the editor: use a credential, then export again\ngrep -c -i \"authorization\" workflows/appointments.json   # expect 0",
        },
      },
    ],
    cheatSheet: [
      "Editor: workflow menu, Download. Import from File or URL.",
      "CLI: n8n export:workflow and n8n import:workflow.",
      "Exports name credentials but hold no secret values.",
      "Import into the same or a newer n8n release.",
      "Pins are exported too. Remove real data first.",
      "Ship sample input and the expected result with each export.",
      "Do not activate imported triggers before credentials are reconnected.",
    ],
    quiz: [
      {
        q: "What does an exported workflow contain about credentials?",
        options: ["The full secret values", "Only their names and ids, not the secrets", "An encrypted copy of the instance key", "Nothing at all, not even the names"],
        answer: 1,
        why: "n8n references the credentials a node used but does not put the secrets in the file.",
      },
      {
        q: "Which move is the riskiest for version compatibility?",
        options: ["Importing into the same version", "Importing older into newer", "Importing a file from a newer n8n into an older one", "Re-exporting on the same tag"],
        answer: 2,
        why: "The older release may not know the newer node versions.",
      },
      {
        q: "Why check pinned data before sharing an export?",
        options: ["Pins slow down the editor", "Pins can be removed only by Git", "Pins change the node names", "Pins are stored in the JSON and may hold real records"],
        answer: 3,
        why: "Pinned output is part of the workflow file, so a real test record can leak.",
      },
      {
        q: "After import, what should you do before activating triggers?",
        options: ["Reconnect credentials and run the sample input", "Delete the volume", "Upgrade n8n", "Disable Docker"],
        answer: 0,
        why: "An active webhook or schedule could start real work before the set-up is verified.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Download your workflow from the editor and open the JSON. Find the nodes array and list the node names.",
        hint: "Use the workflow menu, then Download.",
        solution: "Open appointments.json in a text editor.\nLook for \"nodes\": [ { \"name\": \"Manual Trigger\", ... }, ... ]\nWrite down each name.",
      },
      {
        level: "medium",
        task: "Search the file for secrets and real emails, and write what you found and what you did.",
        hint: "Use grep with several words and an at-sign pattern.",
        solution: "grep -n -i -E \"token|secret|apikey|password|authorization\" file.json\ngrep -n -E \"@[a-z0-9.-]+\\.[a-z]+\" file.json\nExpect only example.com addresses.\nIf anything else appears: remove it, use a credential, export again.",
      },
      {
        level: "hard",
        task: "Rebuild the workflow in a second clean lab from the Git files only, and document the evidence and the cleanup.",
        hint: "Use a different host port and a different container name.",
        solution: "1 Start n8n-clean on the same tag, port 5680.\n2 Import workflows/appointments.json.\n3 Reconnect placeholder credentials.\n4 Run with data/requests.json: expect 5 in, 3 kept, 3 x 200.\n5 Cleanup: docker rm -f n8n-clean; docker volume rm if one was created.\nWrite the counts in the README.",
      },
    ],
    faq: [
      { q: "Why are my credentials missing after import?", a: "Exports do not include secret values. Open each node and select or create a credential in the new instance." },
      { q: "Can I keep exports in a public Git repository?", a: "Only after sanitising: no secrets, no real data, and a check of pinned data. When in doubt, use a private repository." },
      { q: "Should I commit the whole n8n volume?", a: "No. It holds the encryption key and credentials. Commit exported workflow JSON and sample inputs only." },
    ],
  },
};

export default extra;
