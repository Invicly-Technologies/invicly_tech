import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-visual-foundations/n8n-local-lab-setup": {
    plain: [
      "n8n is a tool where you build automations by joining boxes on a canvas. Each box is a node that does one job, like receiving a form or calling a service. A group of connected nodes is a workflow. You can try all of this without paying or touching real data, by running n8n on your own computer.",
      "To run it you use Docker. Docker runs programs in sealed boxes called containers, so you do not install n8n the usual way. You tell Docker which n8n release to use, and Docker starts it. Choosing one fixed release, called pinning, means the screens and node names stay the same while you learn.",
      "n8n keeps your workflows and saved logins in a folder. Inside a container that folder disappears when the container is removed, unless you attach a volume. A volume is storage that Docker keeps separately, like an external drive you plug in.",
      "When n8n starts, open it in a browser and create the owner account. Then load fake data: invented names and example.com emails. Use placeholder credentials too. When you finish, remove the container and the volume and the lab is gone.",
    ],
    deepDive: [
      {
        heading: "Pin the release and why it matters",
        body: "n8n ships often. Nodes get new versions, menus move, and defaults change. If your lab runs whatever is newest, a lesson written last month may not match your screen. Pinning means naming one version tag in the image name, such as docker.n8n.io/n8nio/n8n followed by a colon and the version. Pick a stable release from the n8n release notes, write it in your README, and change it only on purpose.\n\nPinning also helps when you share a workflow. Anyone who runs the same tag gets the same nodes. If you upgrade, do it as a separate step: stop, back up the volume, change the tag, start, and check that your workflows still run.",
        bullets: ["Avoid the latest tag in labs", "Record the tag next to your exports", "Upgrade as its own step, with a backup", "Read the release notes for breaking changes"],
      },
      {
        heading: "What lives in the volume",
        body: "n8n stores its data under /home/node/.n8n inside the container. With the default setup this includes a SQLite database holding your workflows, credentials and execution history, plus a config file that holds the encryption key. n8n uses that key to encrypt saved credentials. If you delete the key but keep the database, the credentials cannot be decrypted.\n\nThis is why the volume matters. Mount it, and a restart keeps everything. Remove it, and you start from nothing. For a lab that is a feature: removing the volume is the cleanest reset there is.",
        visual: {
          type: "layers",
          title: "Inside the lab container",
          layers: [
            { label: "Editor and API", detail: "Served on port 5678" },
            { label: "n8n process", detail: "Runs workflows and triggers" },
            { label: "/home/node/.n8n", detail: "Mounted from your Docker volume" },
            { label: "SQLite database and config", detail: "Workflows, credentials, executions, encryption key" },
          ],
        },
      },
      {
        heading: "Time zone, ports and first sign-in",
        body: "Set GENERIC_TIMEZONE so schedules use your zone, and TZ so system time matches. Publish port 5678 with -p 5678:5678 and open http://localhost:5678. The first screen asks you to create the owner account with an email and a password. This account is local to your lab, so use a throwaway password and do not reuse one from elsewhere.\n\nIf the page does not open, check that the container is running with docker ps and read its output with docker logs n8n-lab. A port already in use is the most common cause; pick another host port such as -p 5679:5678.",
        bullets: ["GENERIC_TIMEZONE controls schedule times", "Port 5678 is the editor", "Owner account is created on first visit", "docker logs shows start-up errors"],
      },
      {
        heading: "Synthetic data and placeholder credentials",
        body: "A lab should never hold real customer records. Build a small file of invented appointment requests: names like Ada Test, emails at example.com, slots on fixed dates. Keep it in a folder in Git so every lab starts with the same input. When a workflow asks for a credential, use a placeholder value and point the node at a local fixture or mock service.\n\nThis habit protects you twice. A mistake cannot leak real data, and a shared export cannot contain secrets you never entered.",
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "Life of a lab",
        steps: [
          { label: "Start", detail: "Pinned image, fresh volume" },
          { label: "Build and test", detail: "Synthetic data only" },
          { label: "Export", detail: "Save workflow JSON to Git" },
          { label: "Tear down", detail: "Remove container and volume" },
        ],
      },
    ],
    examples: [
      {
        title: "Start a lab with Docker Compose",
        explanation:
          "A Compose file records the same settings as the docker run command, so the lab is easy to repeat. Save it as compose.yaml, run docker compose up -d, and open the editor. Expect to see the owner sign-up page at http://localhost:5678. Replace the version placeholder with the release you pinned.",
        code: {
          lang: "yaml",
          code: "services:\n  n8n:\n    image: docker.n8n.io/n8nio/n8n:<version>\n    ports:\n      - \"5678:5678\"\n    environment:\n      - GENERIC_TIMEZONE=Europe/London\n      - TZ=Europe/London\n    volumes:\n      - n8n_lab_data:/home/node/.n8n\nvolumes:\n  n8n_lab_data:",
        },
      },
      {
        title: "Tear the lab down and prove it is gone",
        explanation:
          "docker compose down stops and removes the container but keeps the volume. Adding -v removes the volume as well. After that, starting the lab again shows the owner sign-up page, which is your evidence that nothing was left behind.",
        code: {
          lang: "bash",
          code: "docker compose down -v\ndocker volume ls | grep n8n_lab_data   # prints nothing\ndocker compose up -d                   # fresh lab\n# browser: http://localhost:5678 shows owner sign-up again",
        },
      },
    ],
    cheatSheet: [
      "Image: docker.n8n.io/n8nio/n8n plus a colon and a version tag. Pin it.",
      "Editor: http://localhost:5678 (publish with -p 5678:5678).",
      "Data folder in the container: /home/node/.n8n. Mount a volume there.",
      "Set GENERIC_TIMEZONE and TZ so schedules run in your zone.",
      "docker logs with the container name shows start-up errors.",
      "docker compose down keeps data. docker compose down -v deletes it.",
      "Use example.com emails, invented names and placeholder keys only.",
    ],
    quiz: [
      {
        q: "What is the main reason to pin an n8n version in a lab?",
        options: ["It makes n8n faster", "Screens and node names stay the same as the lesson", "It removes the need for a volume", "It disables credentials"],
        answer: 1,
        why: "A fixed tag means everyone sees the same nodes and menus, so results are repeatable.",
      },
      {
        q: "What happens to workflows if you run n8n in Docker with no volume and remove the container?",
        options: ["They are kept in the browser", "They are copied to Git automatically", "They are lost", "They move to the cloud"],
        answer: 2,
        why: "The data lived inside the container, which is deleted with it.",
      },
      {
        q: "Which folder inside the container should the volume be mounted at?",
        options: ["/var/www", "/tmp/n8n", "/etc/n8n", "/home/node/.n8n"],
        answer: 3,
        why: "n8n stores its database, config and encryption key under /home/node/.n8n.",
      },
      {
        q: "Which data is safe to load into a lab?",
        options: ["Invented requests using example.com emails", "A copy of last month's real bookings", "Customer phone numbers with the digits changed slightly", "A production API key"],
        answer: 0,
        why: "Synthetic data belongs to nobody, so a mistake or a shared export cannot leak anything real.",
      },
      {
        q: "The editor does not open on port 5678. What do you check first?",
        options: ["Whether the container is running and its logs, and whether the port is already used", "Whether the volume is empty", "Whether the owner account exists", "Whether Git is installed"],
        answer: 0,
        why: "docker ps and docker logs reveal a stopped container or a port clash, the usual causes.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Start a pinned n8n container with a named volume and open the editor.",
        hint: "Use docker run with -p 5678:5678 and -v name:/home/node/.n8n.",
        solution: "docker volume create n8n_lab_data\ndocker run -d --name n8n-lab -p 5678:5678 \\\n  -v n8n_lab_data:/home/node/.n8n \\\n  docker.n8n.io/n8nio/n8n:<version>\n# open http://localhost:5678, create the owner account",
      },
      {
        level: "medium",
        task: "Prove the volume keeps your work. Create a workflow named Test, remove and recreate the container, and confirm Test is still there.",
        hint: "Remove the container with docker rm -f but do not remove the volume.",
        solution: "docker rm -f n8n-lab\ndocker run -d --name n8n-lab -p 5678:5678 \\\n  -v n8n_lab_data:/home/node/.n8n \\\n  docker.n8n.io/n8nio/n8n:<version>\n# sign in again: the workflow Test is listed",
      },
      {
        level: "hard",
        task: "Create a synthetic data file of five appointment requests, two of them incomplete, and write a teardown checklist that proves no data remains.",
        hint: "Include an empty email and an empty slot. For the checklist, check containers, volumes and the project folder.",
        solution: "requests.json (example.com addresses only)\n[{\"name\":\"Ada Test\",\"email\":\"ada@example.com\",\"slot\":\"2026-03-02T09:00\"},\n {\"name\":\"Bo Sample\",\"email\":\"\",\"slot\":\"2026-03-02T10:00\"}, ...]\n\nTeardown\n1 docker compose down -v\n2 docker ps -a | grep n8n      -> nothing\n3 docker volume ls | grep n8n  -> nothing\n4 git status                   -> no secrets or exports with real data",
      },
    ],
    faq: [
      { q: "Do I need to pay to use n8n for this path?", a: "No. The self-hosted community edition runs locally and is enough for these labs. Some features are limited to paid plans, and the lessons say so when they matter." },
      { q: "Can I use n8n Cloud instead of Docker?", a: "Yes, a free trial workspace works for most steps. Use a separate throwaway workspace and synthetic data, and note that teardown means deleting the workflows and credentials you made." },
      { q: "Why does my container exit right after starting?", a: "Read docker logs n8n-lab. The usual causes are a port already in use or a volume with the wrong permissions." },
      { q: "Is it safe to store credentials in the lab?", a: "Only placeholders. They are encrypted with the instance key, but a lab is not the place for real secrets." },
    ],
  },

  "n8n-visual-foundations/n8n-items-and-expressions": {
    plain: [
      "In n8n, data travels as items. An item is one record, like one appointment request. A node usually receives several items at once and handles each in turn. You can see them in the table or JSON view on the output side of any node.",
      "Each item holds its fields inside a part called json. A request might have name, email and slot. When a later node needs the email, it asks for it with an expression. An expression is a tiny instruction written between double curly braces, such as {{ $json.email }}.",
      "The word $json means the current item. If three items arrive, the expression is worked out three times, once for each. This is called per-item scope, and it is why one node can personalise ten messages without a loop.",
      "Mistakes are normal. A field might be spelled differently, nested one level deeper, or empty. n8n saves what went into and out of every node in the execution. Compare the input panel with your expression and the problem usually shows itself.",
    ],
    deepDive: [
      {
        heading: "The shape of an item list",
        body: "Under the table view, a node output is a list of objects. Each object has a json key that holds your fields. Some items also have a binary key for files. When you add an Edit Fields node, you can create new fields or change existing ones, and the item list goes on to the next node.\n\nNested data keeps its shape. If a field is an object, you reach into it with dots: {{ $json.customer.email }}. If it is an array, you use an index: {{ $json.slots[0] }}. Keeping these paths in mind makes the input panel easy to read.",
        bullets: ["Output is an array of items", "Fields live under json", "Dots reach into objects", "Square brackets reach into arrays"],
        visual: {
          type: "tree",
          title: "A nested item",
          root: "item.json",
          children: [
            { label: "name", children: ["Ada Test"] },
            { label: "customer", children: ["email", "phone"] },
            { label: "slots", children: ["[0]", "[1]"] },
          ],
        },
      },
      {
        heading: "Mapping fields between nodes",
        body: "Mapping means feeding a value from one node into a parameter of the next. The simplest way is to drag a field from the input panel onto the parameter. n8n writes the expression for you and shows a live preview of the result.\n\nExpressions are JavaScript, so you can do small changes inline: {{ $json.name.toUpperCase() }} or {{ $json.slot.slice(0, 10) }}. Keep these short. If an expression becomes long, move the logic into its own node so you can see its output.",
      },
      {
        heading: "Reaching back to earlier nodes",
        body: "The current item comes from the node just before. To use data from a node further back, name it. {{ $('Webhook').item.json.email }} reads the email of the matching item in the node called Webhook. The word item follows the link between items, so the right record is found even after several steps.\n\nIf you rename a node, expressions that mention it by name need updating. n8n offers to update references, but check the result. Short, clear node names make expressions easier to read.",
        bullets: ["$json is the current item", "$('Name').item follows the matching item", "$('Name').all() returns every item from that node", "Rename nodes carefully"],
      },
      {
        heading: "Finding a mapping mistake in execution data",
        body: "Run the workflow, then open the node that gave the wrong value. Look at its input first: is the field there, with the spelling and nesting you expected? If the input is wrong, the fault is in an earlier node, so walk back one node and repeat. If the input is right, the fault is in your expression.\n\nCommon causes are a different capital letter, a field nested one level deeper, a value that is a number where you wanted text, and an empty string where you assumed the field was missing.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Three ways to read data in an expression",
        columns: [
          { title: "$json.field", points: ["Current item, previous node", "Most common choice", "Short and readable"] },
          { title: "$('Node').item", points: ["Matching item from a named node", "Use when data is several steps back", "Breaks if the node is renamed"] },
          { title: "$('Node').all()", points: ["The full list from a node", "Use for counts and totals", "Returns an array, not one value"] },
        ],
      },
    ],
    examples: [
      {
        title: "Fix an empty email in a confirmation message",
        explanation:
          "A node should write a message to each customer but the email field comes out empty. Step 1: open the execution and select the node. Step 2: read the input panel and find that the field is called Email, with a capital E. Step 3: change the expression to match, run again, and see the right value on all three items.",
        code: {
          lang: "text",
          code: "Before: {{ $json.email }}      -> (empty)\nInput item: { \"Email\": \"ada@example.com\" }\nAfter:  {{ $json.Email }}      -> ada@example.com",
        },
      },
      {
        title: "Use an earlier node and a list",
        explanation:
          "After an HTTP Request node the data is the service response, but you still want the customer name from the start of the flow. Read it from the trigger by name. Then use .all().length in a later node to report how many requests entered.",
        code: {
          lang: "text",
          code: "name:   {{ $('Manual Trigger').item.json.name }}\nstatus: {{ $json.statusCode }}\ncount:  {{ $('Manual Trigger').all().length }}",
        },
      },
    ],
    cheatSheet: [
      "{{ $json.field }} reads a field of the current item.",
      "{{ $json.a.b }} reaches into a nested object; {{ $json.list[0] }} picks an array entry.",
      "{{ $('Node name').item.json.field }} reads from an earlier node.",
      "{{ $('Node name').all().length }} counts the items a node produced.",
      "Drag fields from the input panel to avoid typos.",
      "Field names are case sensitive.",
      "Nodes run once per item unless the setting says otherwise.",
    ],
    quiz: [
      {
        q: "A node gets 4 items and uses {{ $json.name }}. How many times is the expression worked out?",
        options: ["Once for the whole list", "Four times, once per item", "Only for the first item", "Never; it needs a loop node"],
        answer: 1,
        why: "Expressions are evaluated per item, so each item gets its own result.",
      },
      {
        q: "Which expression reads the email from a node called Webhook, several steps back?",
        options: ["{{ $json.Webhook.email }}", "{{ Webhook.email }}", "{{ $('Webhook').item.json.email }}", "{{ $email }}"],
        answer: 2,
        why: "The $('Node name') form selects a named node, and .item follows the matching record.",
      },
      {
        q: "An expression returns empty. What is the best first step?",
        options: ["Delete the workflow", "Add a Wait node", "Restart Docker", "Read the node input in the execution data and compare the field name"],
        answer: 3,
        why: "The input panel shows exactly what arrived, which usually exposes a spelling, case or nesting mistake.",
      },
      {
        q: "How do you reach the city inside { \"customer\": { \"city\": \"Leeds\" } }?",
        options: ["{{ $json.customer.city }}", "{{ $json.customer[city] }}", "{{ $json.city.customer }}", "{{ $json[customer][city] }}"],
        answer: 0,
        why: "Dots walk into nested objects, in the same order as the data.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add an Edit Fields node that creates a field called greeting with the value Hello, followed by the item name.",
        hint: "Mix plain text with an expression.",
        solution: "greeting = Hello, {{ $json.name }}",
      },
      {
        level: "medium",
        task: "Build three items with a Code node or Edit Fields. Make one use the field key Email instead of email, then find out why a later expression returns empty for it.",
        hint: "Open the execution, select the later node and compare its input items.",
        solution: "Items: { email }, { email }, { Email }\nExpression {{ $json.email }} is empty for item 3.\nFix: normalise first, for example\nemail = {{ $json.email || $json.Email }}",
      },
      {
        level: "hard",
        task: "After an HTTP Request, produce one item per request with the original name plus the response status, without a loop.",
        hint: "The HTTP node runs once per item. Use the trigger node by name for the name.",
        solution: "Edit Fields after HTTP Request\n  name   = {{ $('Manual Trigger').item.json.name }}\n  status = {{ $json.statusCode }}\nCheck: output item count equals trigger item count.",
      },
    ],
    faq: [
      { q: "What is the difference between an item and a field?", a: "An item is one whole record. Fields are the named values inside it, such as name and email." },
      { q: "Do I need to know JavaScript to use expressions?", a: "Not much. Reading fields and small changes like toUpperCase() or slice() cover most cases. Move anything longer into its own node." },
      { q: "Why does my expression work in the preview but fail in a run?", a: "The preview may use pinned or test data. Check the real input in the execution data." },
    ],
  },

  "n8n-visual-foundations/n8n-first-deterministic-flow": {
    plain: [
      "A deterministic workflow gives the same result whenever you give it the same input. That is what makes it testable. In this lesson you build one that handles appointment requests: it starts, checks each request, and sends the good ones to a local test service.",
      "A trigger is the node that starts a workflow. The Manual Trigger starts when you press the Execute workflow button. The Schedule Trigger starts on a timer, such as every weekday at 09:00. While building, use the manual one so nothing runs by surprise.",
      "The Filter node checks each item against conditions and keeps only the ones that pass. Here it keeps requests that have a name, an email and a slot. Incomplete ones are not passed on.",
      "Then the HTTP Request node sends each good request to a fixture. A fixture is a small fake service on your own machine, so no real system is touched. Pinning a node's output saves that data, so you can test the next steps again and again.",
    ],
    deepDive: [
      {
        heading: "Manual and schedule triggers",
        body: "Every workflow needs a trigger. A manual trigger is for development: click the button and the workflow runs once. A schedule trigger runs by itself once the workflow is activated. You choose an interval or a cron expression, and n8n uses the workflow time zone to decide when a time such as 09:00 happens.\n\nIn a lab, set the time zone in the environment and also check the workflow settings. A schedule that runs an hour late after a clock change is nearly always a time zone issue. Activate a schedule only when you want it to run, and deactivate it when you are done.",
        bullets: ["Manual trigger: you control each run", "Schedule trigger: needs an active workflow", "Set GENERIC_TIMEZONE and check workflow settings", "Deactivate test schedules"],
      },
      {
        heading: "Filtering incomplete requests",
        body: "The Filter node has one or more conditions. Each condition checks a field, for example email is not empty. With several conditions you choose whether all must match or any. For this flow all three fields must be present.\n\nItems that do not match are dropped from the Filter output. Because dropped items vanish quietly, check the counts: 5 in, 3 out means 2 were rejected. In later lessons you will send them to a review path instead of discarding them.",
        visual: {
          type: "compare",
          title: "Filter outcome for five synthetic requests",
          columns: [
            { title: "Kept (3)", points: ["Ada Test, all fields present", "Cy Demo, all fields present", "Di Fixture, all fields present"] },
            { title: "Dropped (2)", points: ["Bo Sample, email empty", "Ed Mock, slot empty", "Dropped items are not passed on"] },
          ],
        },
      },
      {
        heading: "Calling a local fixture with HTTP Request",
        body: "The HTTP Request node needs a method, a URL and, for POST, a body. Pick POST, enter the fixture URL and send the fields as JSON. When n8n runs in Docker, localhost means the container itself. To reach a service on your own computer use host.docker.internal on Docker Desktop, or put both on the same Compose network and use the service name.\n\nThe node returns the response as items. Check the status code and the body. A 2xx code means the fixture accepted the request. A 4xx or 5xx makes the node fail by default, and you can see the error in the execution data.",
        bullets: ["POST with a JSON body", "host.docker.internal or a Compose service name, not localhost", "Read statusCode and body in the output", "Errors stop the run unless you change the setting"],
      },
      {
        heading: "Pin data to repeat a test",
        body: "Pinning saves the output of a node. When you run the workflow, n8n uses the pinned data in place of running that node. This means your trigger can supply the same five requests every time, and you can focus on the Filter and HTTP steps.\n\nPins are for development only. Activated, production runs ignore them. The risk is forgetting a pin: later edits to the source seem to have no effect. A pinned node shows a pin icon, so scan for it when results look stale.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "One test run, message by message",
        actors: ["You", "n8n workflow", "Local fixture"],
        messages: [
          { from: 0, to: 1, label: "Click Execute workflow" },
          { from: 1, to: 1, label: "Filter keeps 3 of 5 requests" },
          { from: 1, to: 2, label: "POST each kept request" },
          { from: 2, to: 1, label: "200 accepted" },
          { from: 1, to: 0, label: "Execution shows 3 successes" },
        ],
      },
    ],
    examples: [
      {
        title: "Build the flow in five steps",
        explanation:
          "Step 1: add a Manual Trigger and an Edit Fields node that outputs five synthetic requests (use a Code node if you prefer). Step 2: add a Filter with three not-empty conditions. Step 3: add an HTTP Request that POSTs to the fixture. Step 4: run and confirm 3 items reach the HTTP node. Step 5: pin the first node's output and run again.",
        code: {
          lang: "text",
          code: "Manual Trigger -> Requests (5 items) -> Filter (3 kept)\n  -> HTTP Request POST http://host.docker.internal:8080/requests\nExpect: HTTP node shows 3 output items, each statusCode 200",
        },
      },
      {
        title: "Add a weekday schedule safely",
        explanation:
          "To run the flow at 09:00 on weekdays, add a Schedule Trigger with a cron expression and make sure the time zone is set. Test it by changing the cron to the next minute, activating, watching the execution list, then deactivating. This confirms both the time and the zone.",
        code: {
          lang: "text",
          code: "Schedule Trigger\n  Mode: Custom (Cron)   0 9 * * 1-5\n  Workflow time zone: Europe/London\nTest: set 12 14 * * * (next minute), activate, check Executions, deactivate",
        },
      },
    ],
    cheatSheet: [
      "Manual Trigger runs on click. Schedule Trigger needs an active workflow.",
      "Cron 0 9 * * 1-5 means 09:00 Monday to Friday.",
      "Filter drops non-matching items; count items in and out.",
      "From Docker, localhost is the container. Use host.docker.internal or a Compose service name.",
      "Pin icon: output is frozen for tests only.",
      "Check statusCode in HTTP Request output.",
      "Deactivate test schedules when finished.",
    ],
    quiz: [
      {
        q: "Why use a Manual Trigger while building?",
        options: ["It is the only trigger that works in Docker", "It keeps data longer", "It is required before a Filter", "Nothing runs until you click, so each test is controlled"],
        answer: 3,
        why: "You decide when it runs, which makes tests repeatable and avoids surprise runs.",
      },
      {
        q: "A Filter receives 5 items and outputs 3. What happened to the other 2?",
        options: ["They were dropped from that output", "They were queued for later", "They were fixed automatically", "They moved to an error workflow"],
        answer: 0,
        why: "Items that fail the conditions are not passed on from the Filter output.",
      },
      {
        q: "n8n in Docker must call a fixture on your computer. Which URL host is usually right on Docker Desktop?",
        options: ["localhost", "host.docker.internal", "0.0.0.0", "n8n.local"],
        answer: 1,
        why: "localhost inside the container is the container itself, not your computer.",
      },
      {
        q: "You edited the trigger data but later nodes still see the old data. What is the likely cause?",
        options: ["The Filter is broken", "The time zone is wrong", "A node still has pinned data", "The volume is full"],
        answer: 2,
        why: "A pin replaces the node run with saved output, so edits upstream do not reach it.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a workflow with a Manual Trigger and an Edit Fields node that outputs three synthetic requests, then run it.",
        hint: "Use name, email and slot as field names.",
        solution: "Manual Trigger -> Edit Fields\nOutput table shows 3 rows with name, email, slot.",
      },
      {
        level: "medium",
        task: "Add a Filter so only requests with a non-empty email and slot continue, and prove the counts.",
        hint: "Include two items on purpose with an empty value.",
        solution: "Input: 5 items. Filter: email not empty AND slot not empty.\nOutput: 3 items.\nCheck: 5 - 3 = 2 rejected (Bo Sample, Ed Mock).",
      },
      {
        level: "hard",
        task: "POST the kept requests to a local fixture, pin the input, break the URL on purpose, read the error in the execution, then fix it.",
        hint: "A very small fixture can be a script that returns 200 and logs the body.",
        solution: "1 python3 -m http.server is not enough for POST; use a tiny script that answers 200.\n2 Set URL to a wrong port: execution shows connection refused on HTTP Request.\n3 Fix port. Run again: 3 items, statusCode 200.\n4 Unpin the first node and deactivate any schedule.",
      },
    ],
    faq: [
      { q: "What is the difference between running a workflow and activating it?", a: "Running executes it once by hand for testing. Activating turns on its triggers, so schedules and webhooks run by themselves." },
      { q: "Why did my schedule fire at the wrong hour?", a: "Usually a time zone mismatch. Set the workflow time zone and the instance GENERIC_TIMEZONE." },
      { q: "Can I test without calling a real service?", a: "Yes. Point HTTP Request at a local fixture or a mock service so tests are fast and safe." },
      { q: "What does deterministic mean here?", a: "The same input always gives the same output, so a failing test means something changed." },
    ],
  },
};

export default extra;
