import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-api-and-webhook-basics/n8n-webhook-intake": {
    plain: [
      "Many systems tell you something happened by sending an HTTP request to a web address. In n8n, a Webhook node gives you that address. When a request arrives, the workflow starts and the request body becomes the first item.",
      "n8n gives every Webhook node two addresses. The test address only works while you are looking at the editor and have clicked the listen button. The production address works all the time, but only once the workflow is active. Put the production address in the system that sends the requests.",
      "Because the address is public, you must check who is calling. The Webhook node can require a secret header, a username and password, or a signed token. Calls without the right secret are refused before your workflow runs.",
      "Then check the data. A booking needs a name, an email, a service and a start time. If something is missing, answer with a 400 status code. If the data is good, save it first and answer with 202, which means received and will be handled. Saving first means you never promise something you could lose.",
    ],
    deepDive: [
      {
        heading: "Test and production endpoints",
        body: "While you build, you click Listen for test event, send a request to the test address and see the data appear in the editor. That address contains /webhook-test/ and stops listening after one event. The production address contains /webhook/ and only works when the workflow is active. Executions from it appear in the Executions list, not in the canvas.\n\nA common surprise is that the test run works but production returns 404. The usual cause is that the workflow is not active, or the path or HTTP method differs. Newer n8n versions may call activating 'publishing', but the idea is the same: the live version is the one the production address runs.",
        bullets: ["Test URL: /webhook-test/PATH, one event at a time", "Production URL: /webhook/PATH, needs an active workflow", "Path and HTTP method must match what the caller sends", "Use a fixed, hard-to-guess path as well as authentication"],
      },
      {
        heading: "Authenticate the caller",
        body: "On the Webhook node, set Authentication to Basic, Header or JWT and pick a credential. With Header auth you choose a header name, such as X-Booking-Key, and a long random value. n8n returns 403 when the header is missing or wrong, before any later node runs.\n\nThe node also has an IP allowlist option and an allowed origins option for browsers. Treat these as extra layers, not replacements. Keep the secret value in the credential, and share it with the caller through a safe channel. Change it if it ever appears in a chat, a log or a screenshot.",
        bullets: ["Header auth: simple shared secret in a header", "Basic auth: username and password", "JWT auth: a signed token you verify", "IP allowlist: useful only when the sender has fixed addresses"],
        visual: {
          type: "layers",
          title: "Defence in layers for a public webhook",
          layers: [
            { label: "Network", detail: "HTTPS only, optional IP allowlist" },
            { label: "Authentication", detail: "Header, Basic or JWT credential" },
            { label: "Validation", detail: "Required fields, types, size" },
            { label: "Durable storage", detail: "Save with a request ID" },
            { label: "Response", detail: "Clear status code" },
          ],
        },
      },
      {
        heading: "Validate fields and size",
        body: "Never assume the body is well formed. After the Webhook node, add an If or Code step that checks required fields, simple types and allowed values. Check dates are valid RFC 3339 strings and the email looks like an email. Reject anything else with 400 and a short message that names the field.\n\nSize matters too. n8n limits request bodies by default to 16 MiB, set by the N8N_PAYLOAD_SIZE_MAX setting, and a booking request needs a tiny fraction of that. Put a stricter limit in front of n8n, in a reverse proxy, if you can. Large bodies waste memory and make executions slow.",
        bullets: ["Check required fields before anything else", "Return the field name in the 400 message", "Limit body size at the proxy as well", "Log a request ID, not the whole personal data"],
      },
      {
        heading: "Store first, then acknowledge",
        body: "A caller treats a 2xx reply as 'you can stop worrying'. So send it only after the request is saved somewhere durable, such as an n8n data table or a database row. Use the request ID from the caller as a unique key. If the same request comes again, the insert fails or finds the old row, and you reply with the same answer instead of making a duplicate.\n\nIn the Webhook node set Respond to Using 'Respond to Webhook' Node. Then the Respond to Webhook node, placed after the save step, sends 202 and a JSON body. Heavy work, such as sending emails or calling a model, can continue after the reply.",
        bullets: ["Unique request ID gives duplicate protection", "Respond after the save, not before", "202 means accepted, not finished", "Do slow work after the reply"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which status code to return",
        root: "Incoming booking request",
        children: [
          { label: "202 Accepted", children: ["Authenticated", "Valid", "Saved"] },
          { label: "400 Bad Request", children: ["Missing field", "Invalid date or email"] },
          { label: "401 or 403", children: ["Missing secret", "Wrong secret"] },
          { label: "413 Payload Too Large", children: ["Body over the limit"] },
          { label: "503 Service Unavailable", children: ["Could not save, caller should retry"] },
        ],
      },
    ],
    examples: [
      {
        title: "Validate a booking in a Code node",
        explanation: "After the Webhook node, a Code node (run once for all items) checks the body. A bad item is flagged so an If node can send 400. Test it with the example payload from the explainer.",
        code: {
          lang: "javascript",
          code: "const b = $input.first().json.body;\nconst errors = [];\nfor (const f of [\"requestId\", \"name\", \"email\", \"service\", \"start\"]) {\n  if (!b[f]) errors.push(\"missing \" + f);\n}\nif (b.email && !/^[^@\\s]+@[^@\\s]+$/.test(b.email)) errors.push(\"bad email\");\nif (b.start && Number.isNaN(Date.parse(b.start))) errors.push(\"bad start\");\nreturn [{ json: { ok: errors.length === 0, errors, body: b } }];",
        },
      },
      {
        title: "Call the production URL with curl",
        explanation: "Prerequisites: an active workflow with Header auth set to X-Booking-Key. Replace the host and secret with placeholders from your lab. Expected evidence: HTTP 202 and a new execution in the Executions list. Cleanup: deactivate the workflow and delete the test rows.",
        code: {
          lang: "bash",
          code: "curl -i -X POST https://n8n.example.com/webhook/bookings \\\n  -H \"X-Booking-Key: <secret>\" \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"requestId\":\"req-1042\",\"name\":\"Alex Example\",\"email\":\"alex@example.com\",\"service\":\"consultation\",\"start\":\"2027-03-02T09:30:00+01:00\"}'",
        },
      },
    ],
    cheatSheet: [
      "Test URL has /webhook-test/ and works for one event; production URL has /webhook/ and needs an active workflow.",
      "Set Authentication on the Webhook node: Basic, Header or JWT.",
      "Return 400 for bad input, 401 or 403 for bad credentials, 413 for too large, 202 for accepted.",
      "Default body limit is 16 MiB (N8N_PAYLOAD_SIZE_MAX); set a lower one at your proxy.",
      "Respond to Webhook node gives you control of status code, headers and body.",
      "Save the request with its request ID before replying 2xx.",
      "A repeated request ID should return the earlier answer, not create a new booking.",
    ],
    quiz: [
      {
        q: "The test run worked but the real caller gets 404. What is the most likely cause?",
        options: ["The workflow is not active, so the production URL is not live", "The test URL expired after a day", "n8n blocks all callers outside the editor", "The caller must use HTTP GET"],
        answer: 0,
        why: "The production URL only runs when the workflow is active; the test URL works only while listening.",
      },
      {
        q: "When should a webhook workflow send its 202 response?",
        options: ["As soon as the request arrives", "After the model has produced a summary", "After the request has been validated and saved", "After the booking is confirmed by the customer"],
        answer: 2,
        why: "A 2xx reply is a promise; save the request first so the promise holds even if later steps fail.",
      },
      {
        q: "Which status code suits a request with a missing email field?",
        options: ["202 Accepted", "500 Internal Server Error", "404 Not Found", "400 Bad Request"],
        answer: 3,
        why: "The caller sent invalid data, which is a client error, so a 4xx code like 400 is right.",
      },
      {
        q: "Which option stops strangers from starting your workflow?",
        options: ["Hard-coding the secret in an expression", "Header authentication with a stored credential", "Using a long workflow name", "Turning on the Raw Body option"],
        answer: 1,
        why: "Header auth checks a secret on every call and n8n refuses calls without it.",
      },
      {
        q: "Why use the caller's request ID as a unique key?",
        options: ["It makes the webhook URL shorter", "It lets n8n skip authentication", "It speeds up the model call", "A retried request can be recognised and not booked twice"],
        answer: 3,
        why: "Senders retry; a unique key lets you spot repeats and answer the same way.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a Webhook node with path bookings-lab. Send one request to the test URL with curl and find the data in the editor. Then activate the workflow and send to the production URL.",
        hint: "Click Listen for test event first. The production path has /webhook/ instead of /webhook-test/.",
        solution: "Test: curl -X POST https://n8n.example.com/webhook-test/bookings-lab -d '{\"a\":1}' -H 'Content-Type: application/json'\nEvidence: the body appears in the Webhook node output.\nProduction: activate, send to /webhook/bookings-lab.\nEvidence: a new row in Executions.\nCleanup: deactivate the workflow.",
      },
      {
        level: "medium",
        task: "Add Header auth to the webhook with a placeholder secret. Show that a call without the header is refused and a call with it is accepted.",
        hint: "Create a Header Auth credential with name X-Booking-Key and a long random value, then select it on the node.",
        solution: "Without header: curl -i ... returns 403.\nWith header: curl -i -H 'X-Booking-Key: <secret>' ... returns 200 or your own response.\nEvidence: only the second call creates an execution.\nRollback: set Authentication back to None only in a closed lab.",
      },
      {
        level: "hard",
        task: "Build the full intake: authenticate, validate fields, insert into a data table keyed by requestId, then respond 202. Send the same requestId twice and show one row.",
        hint: "Use Webhook with Respond to Webhook, an If node for validation, and a Data table node. Check for an existing row before inserting.",
        solution: "Webhook (Header auth, Respond via node)\n-> Code: validate, set ok\n-> If ok false: Respond 400 with errors\n-> Data table: Get row where requestId equals\n-> If found: Respond 202 with the saved id\n-> Else Data table: Insert row, then Respond 202.\nEvidence: second call returns 202 and the table still has one row.\nCleanup: delete test rows.",
      },
    ],
    faq: [
      { q: "Why does my webhook work in the editor but not live?", a: "The editor uses the test URL. The live caller needs the production URL, and the workflow must be active." },
      { q: "Is a secret in the URL path enough?", a: "No. Paths leak in logs and screenshots. Use real authentication and treat the path as extra." },
      { q: "Should I reply 200 or 202?", a: "Use 202 when you saved the request but will process it later. Use 200 when the work is finished in the reply." },
      { q: "Can the same event arrive twice?", a: "Yes, senders often retry. Use a unique request ID and ignore repeats you have stored." },
    ],
  },

  "n8n-api-and-webhook-basics/n8n-connectors-credentials": {
    plain: [
      "n8n ships with hundreds of connector nodes. A Google Calendar node, a Slack node and a Postgres node each know how to talk to one service. You choose an action such as Create event, fill a few fields, and the node builds the request for you.",
      "Sometimes no connector has the endpoint you need. For that, n8n has the HTTP Request node. You give it a method such as GET or POST, a URL, and maybe a query or body. It works with any web API, but you must read the API documentation yourself.",
      "Both kinds of node use credentials. A credential is a saved login or key that n8n stores encrypted. Nodes use it without showing the secret. This keeps keys out of the canvas, out of exports and out of the execution data you share.",
      "Give each credential the least access it needs. A workflow that only reads a calendar should not hold a key that can delete events. If a key leaks, the harm stays small. And keep a plan for changing keys, because every key should be replaced one day.",
    ],
    deepDive: [
      {
        heading: "Choosing between a connector and HTTP Request",
        body: "Start with the connector. It already knows the service's field names, paging and sign-in method, and n8n updates it when the service changes. You get clearer errors too.\n\nSwitch to HTTP Request when the connector does not offer your action, when you need a newer endpoint, or when you call your own service. The HTTP Request node can still use a stored credential: choose Authentication, then Predefined Credential Type for a service n8n knows, or Generic Credential Type for header, basic or bearer auth. Either way the secret stays in the credential.",
        bullets: ["Connector: faster to build, safer defaults", "HTTP Request: any endpoint, more setup", "Use a predefined credential type when one exists", "Keep the base URL in one place, not repeated in many nodes"],
      },
      {
        heading: "Scoped credentials and least privilege",
        body: "Most services let you create a key with limited permissions: read-only, one calendar, one folder, or one project. Create a separate key for each workflow or purpose, and name the credential clearly, such as calendar-read-staging.\n\nSeparate keys also give you separate audit trails and a safe way to revoke one without breaking the rest. Use test accounts and test keys in your lab. Never reuse a production admin key, and never put a key into a Set node or an expression, because that value then appears in execution data.",
        bullets: ["One credential per purpose", "Read-only when the workflow only reads", "Separate staging and production keys", "Name credentials so their scope is obvious"],
        visual: {
          type: "layers",
          title: "Where a secret may and may not live",
          layers: [
            { label: "Service key vault", detail: "Source of the key; you create and revoke it here" },
            { label: "n8n credential", detail: "Encrypted storage; nodes use it by selection" },
            { label: "Node parameter or expression", detail: "Never put a key here" },
            { label: "Execution data and exports", detail: "Must hold no secret values" },
          ],
        },
      },
      {
        heading: "Testing error responses",
        body: "A workflow that works once is not yet reliable. Test how the API fails. Try a wrong key to see a 401, a missing record for a 404, and a burst of calls for a 429 rate limit. Read the status code and the response body.\n\nBy default the HTTP Request node stops the workflow on a 4xx or 5xx. You can instead set the node's On Error setting to continue using the error output, and send failed items to a review path. The Retry On Fail setting retries with a wait, which suits temporary problems such as 429 or 503 but not a 401.",
        bullets: ["401: key wrong or expired; do not retry", "404: record missing; handle as a business case", "429: slow down; retry with a wait", "5xx: service trouble; retry a few times then alert"],
      },
      {
        heading: "Rotating a credential safely",
        body: "Rotation is easy when you do it in the right order. First create the new key in the service with the same scope. Add it as a second credential in n8n and run one safe test call. Then switch each node to the new credential, one workflow at a time, and watch the next runs succeed. Only after that revoke the old key and delete the old credential.\n\nIf something breaks, you can switch a node back while the old key still works. That is your rollback. Write down which workflows use which credential so none is forgotten.",
        bullets: ["Create and test before you switch", "Switch workflow by workflow", "Revoke last", "Keep a list of credential users"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What to do with each API error",
        root: "HTTP Request returns an error",
        children: [
          { label: "401 or 403", children: ["Stop", "Alert the owner", "Check the credential"] },
          { label: "404", children: ["Treat as not found", "Send to a review path"] },
          { label: "429", children: ["Wait", "Retry with backoff"] },
          { label: "500 to 503", children: ["Retry a few times", "Then alert"] },
        ],
      },
    ],
    examples: [
      {
        title: "Read-only lookup with a stored credential",
        explanation: "An HTTP Request node reads a synthetic availability API. The key lives in a Header Auth credential. Prerequisite: a local mock API at the example address. Evidence: a 200 response with a list of slots. Cleanup: delete the credential after the lab.",
        code: {
          lang: "json",
          code: "{\n  \"method\": \"GET\",\n  \"url\": \"https://api.example.com/v1/slots\",\n  \"authentication\": \"genericCredentialType\",\n  \"genericAuthType\": \"httpHeaderAuth\",\n  \"sendQuery\": true,\n  \"queryParameters\": { \"parameters\": [{ \"name\": \"date\", \"value\": \"2027-03-02\" }] }\n}",
        },
      },
      {
        title: "Rotate a key with no gap",
        explanation: "You rotate the key for a calendar-read credential. Follow the order, and note what you expect to see at each step.",
        code: {
          lang: "text",
          code: "1. Service: create key B (read-only), keep key A\n2. n8n: new credential calendar-read-b with key B\n3. Run the node manually -> expect 200\n4. Switch each node to calendar-read-b\n5. Wait for one scheduled run -> expect success\n6. Service: revoke key A\n7. n8n: delete credential calendar-read-a\nRollback before step 6: select the old credential again.",
        },
      },
    ],
    cheatSheet: [
      "Connector first; HTTP Request when no connector has the endpoint.",
      "Store secrets only in n8n credentials, never in parameters, expressions or Set nodes.",
      "One credential per purpose, with the smallest scope that works.",
      "Test a 401, a 404 and a 429 before trusting a workflow.",
      "Retry On Fail suits 429 and 5xx; do not retry a 401.",
      "On Error can continue using the error output so failures go to review.",
      "Rotate: create, test, switch, then revoke the old key.",
    ],
    quiz: [
      {
        q: "Which is the best reason to prefer a connector node?",
        options: ["It handles that service's fields, paging and auth for you", "It is the only node that can use credentials", "It never returns errors", "It is always faster than a raw request"],
        answer: 0,
        why: "Connectors encode the service's details, so there is less to get wrong.",
      },
      {
        q: "Where should an API key be stored?",
        options: ["In a Set node at the start of the workflow", "In the workflow name", "In an n8n credential", "In an expression in the URL"],
        answer: 2,
        why: "Credentials are stored encrypted and keep the secret out of node fields and exports.",
      },
      {
        q: "A call returns 429. What is a sensible response?",
        options: ["Revoke the key", "Delete the workflow", "Switch to an admin key", "Wait and retry with a back-off"],
        answer: 3,
        why: "429 means too many requests; waiting and retrying later is the usual fix.",
      },
      {
        q: "What is the safe order when rotating a key?",
        options: ["Revoke the old key, then create a new one", "Create and test the new key, switch nodes, then revoke the old", "Delete the credential, then edit the workflow", "Change the key in the service only"],
        answer: 1,
        why: "Creating and testing first means live workflows never lose access.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Replace a key pasted in an HTTP Request node's header with a Header Auth credential.",
        hint: "Choose Authentication, Generic Credential Type, Header Auth, then create the credential.",
        solution: "Before: header X-Api-Key typed in the node.\nAfter: Authentication = Generic Credential Type, Header Auth, credential api-example-read.\nEvidence: the node still returns 200 and the key no longer shows in the node JSON when you copy it.\nCleanup: delete the old header value.",
      },
      {
        level: "medium",
        task: "Call a mock API that returns 401, 404 and 429 on request. Show a different workflow path for each.",
        hint: "Set the HTTP Request node On Error to Continue using error output, then test the status code in a Switch.",
        solution: "HTTP Request (On Error: continue using error output, Never Error off)\n-> error output -> Switch on {{ $json.error.httpCode }}\n401 -> alert branch\n404 -> review branch\n429 -> Wait 30 s -> back to HTTP Request\nEvidence: three test runs end in three different branches.",
      },
      {
        level: "hard",
        task: "Write a rotation runbook for a credential used by three workflows, including how you verify and how you roll back.",
        hint: "List users of the credential first. Plan a test after each switch.",
        solution: "Inventory: workflow A, B, C use cred-v1.\n1 Create key v2 (same scope) and cred-v2.\n2 Test with a manual run in a copy.\n3 Switch A, run, check. Repeat for B and C.\n4 Wait one full schedule cycle.\n5 Revoke key v1, delete cred-v1.\nRollback before 5: select cred-v1 on the failing workflow.\nAfter 5: create a new key; the old one cannot be restored.",
      },
    ],
    faq: [
      { q: "Are n8n credentials safe?", a: "n8n stores them encrypted using the instance encryption key. Keep that key backed up and private, or the credentials cannot be read after a restore." },
      { q: "Can I use the same credential in many workflows?", a: "Yes, but then rotation affects all of them. One credential per purpose keeps changes small." },
      { q: "What if the connector lacks an option I need?", a: "Use the HTTP Request node against the service's API, still with a credential." },
      { q: "How often should I rotate keys?", a: "On a regular schedule your team agrees, and straight away if a key may have leaked." },
    ],
  },

  "n8n-api-and-webhook-basics/n8n-schedules-and-cursors": {
    plain: [
      "Not every system can call you. Some only let you ask them for news. Asking on a timer is called polling. In n8n the Schedule Trigger node starts a workflow every few minutes, hourly, daily or on a cron pattern.",
      "The hard part of polling is remembering where you stopped. Imagine a list of new orders. If you ask for the last 15 minutes every 15 minutes, a late run misses orders and an early run repeats them. Instead, save a cursor: the time or ID of the last order you handled. Each run asks for everything after the cursor.",
      "Time zones need care too. A schedule saying 09:00 means 09:00 in some time zone. In n8n, set the time zone in the workflow settings, such as Europe/Berlin, so you do not depend on the server default.",
      "Even with a cursor, duplicates can appear, for example when a run fails after processing some items. Keep a processed key for each item, and skip those you have already done. Finally test the failure case: stop the workflow for an hour and check that the next run catches up.",
    ],
    deepDive: [
      {
        heading: "Polling compared with webhooks",
        body: "A webhook is push: the source calls you the moment something happens. It is fast and cheap, but it needs a public address, authentication and handling of retries. If you are down, events can be lost unless the sender retries.\n\nPolling is pull: you ask on a timer. It needs no public address, so it works behind a firewall and with services that offer no webhooks. The cost is delay up to one interval and some wasted calls when nothing changed. Many real systems use both: a webhook for speed and a daily poll to catch anything missed.",
        bullets: ["Webhook: fast, needs a public URL", "Polling: simple, delayed, you control the rate", "Combine them for safety", "Check the source's rate limits before choosing an interval"],
      },
      {
        heading: "Persisting a cursor or a processed key",
        body: "A cursor must survive restarts, so keep it outside the running workflow. Good places are an n8n data table, a database row or a small file. Read it at the start of each run and write the new value only at the end, once processing worked.\n\nIf the source has no reliable order, keep a set of processed event IDs instead. The Remove Duplicates node can do this: its mode for items processed in previous executions remembers values between runs, and it has a clear history operation for resets. A cursor is smaller; a processed-key set is more forgiving about order.",
        bullets: ["Store the cursor in a data table or database", "Write it last, after success", "Use event IDs when order is not reliable", "Keep a way to reset it for testing"],
        visual: {
          type: "sequence",
          title: "Cursor read and write in one run",
          actors: ["Schedule", "Workflow", "Data table", "Source API"],
          messages: [
            { from: 0, to: 1, label: "Fire at 09:00 Europe/Berlin" },
            { from: 1, to: 2, label: "Get cursor" },
            { from: 2, to: 1, label: "Last ID: 4021" },
            { from: 1, to: 3, label: "List items with ID above 4021" },
            { from: 3, to: 1, label: "Items 4022 to 4030" },
            { from: 1, to: 1, label: "Process each new item" },
            { from: 1, to: 2, label: "Save cursor 4030" },
          ],
        },
      },
      {
        heading: "Time zones and schedules",
        body: "The Schedule Trigger follows the workflow's time zone, set in the workflow settings. If you leave it empty, n8n uses the instance setting, which comes from the GENERIC_TIMEZONE environment variable. These can differ from the time zone of your users, so set it deliberately.\n\nDaylight saving time can surprise you. A daily job at 02:30 may not exist on the day the clocks jump forward. Pick a safe hour, or use UTC for machine-to-machine jobs. Store dates in RFC 3339 form with an offset so the cursor means the same thing everywhere.",
        bullets: ["Set the time zone per workflow", "Use IANA names such as Europe/Berlin", "Avoid hours that vanish at clock changes", "Store cursors as UTC timestamps or IDs"],
      },
      {
        heading: "Testing catch-up after downtime",
        body: "A Schedule Trigger does not replay missed runs. If n8n is stopped for an hour, those runs simply do not happen. What saves you is the cursor: the next run asks for everything after it, so the missed items come back in one larger batch.\n\nTest this on purpose. Put three synthetic items in the source, run once, add four more, deactivate the workflow, wait for two intervals, activate it, and check that all seven were processed exactly once. If the batch could be large, add paging so one run does not time out.",
        bullets: ["Deactivate for a few intervals on purpose", "Count processed items against the source", "Check no item was handled twice", "Add paging for large catch-up batches"],
      },
    ],
    moreVisuals: [
      {
        type: "cycle",
        title: "The polling loop over time",
        steps: [
          { label: "Wait", detail: "Until the next interval" },
          { label: "Ask since cursor", detail: "Only newer items" },
          { label: "Process and de-duplicate" },
          { label: "Move cursor forward", detail: "After success" },
        ],
      },
    ],
    examples: [
      {
        title: "Filter new items with a cursor in a Code node",
        explanation: "A previous node returned the saved cursor, and the HTTP Request returned items with numeric IDs. This code keeps only newer items and passes the highest ID on so a later node can save it.",
        code: {
          lang: "javascript",
          code: "const cursor = Number($('Get cursor').first().json.lastId ?? 0);\nconst items = $input.all().map(i => i.json);\nconst fresh = items.filter(x => Number(x.id) > cursor);\nconst newCursor = fresh.length\n  ? Math.max(...fresh.map(x => Number(x.id)))\n  : cursor;\nreturn [{ json: { fresh, newCursor, count: fresh.length } }];",
        },
      },
      {
        title: "Catch-up test plan",
        explanation: "Prerequisites: a mock source with a list endpoint and a data table with one cursor row. Expected evidence: seven processed rows with no repeats. Cleanup: delete test rows and reset the cursor to zero.",
        code: {
          lang: "text",
          code: "1 Source has items 1-3. Run workflow. Cursor = 3.\n2 Add items 4-7 to the source.\n3 Deactivate the workflow for two intervals.\n4 Activate. Wait for the next run.\n5 Check: processed table has IDs 1-7 once each.\n6 Check: cursor = 7.\n7 Reset cursor to 0 for the next test.",
        },
      },
    ],
    cheatSheet: [
      "Use a webhook when the source can push; poll when it cannot.",
      "Save the cursor in a data table or database, not in the running workflow.",
      "Write the cursor after processing succeeds.",
      "Set the workflow time zone in Settings; use IANA names like Europe/Berlin.",
      "GENERIC_TIMEZONE sets the instance default time zone.",
      "Remove Duplicates can skip items seen in previous executions.",
      "Schedule Trigger does not replay missed runs; the cursor provides the catch-up.",
      "Test by deactivating the workflow for a few intervals.",
    ],
    quiz: [
      {
        q: "A workflow asks for items from the last 15 minutes every 15 minutes. What can go wrong?",
        options: ["Nothing, this is the best method", "Items are missed after a late run or downtime", "The time zone is ignored", "The credential expires"],
        answer: 1,
        why: "A fixed window leaves gaps when a run is late or skipped; a cursor does not.",
      },
      {
        q: "When should the new cursor be saved?",
        options: ["Before fetching items", "At the same time as the schedule fires", "Never, it is kept automatically", "After the new items were processed successfully"],
        answer: 3,
        why: "Saving it last means a failed run is retried instead of skipping items.",
      },
      {
        q: "Where does the Schedule Trigger get its time zone?",
        options: ["The workflow setting, or the instance default if none is set", "The browser of the person who last edited", "The time zone of the source API", "Always UTC"],
        answer: 0,
        why: "Workflow settings come first, then the instance setting such as GENERIC_TIMEZONE.",
      },
      {
        q: "n8n was stopped for an hour. What happens to the missed scheduled runs?",
        options: ["They run all at once on restart", "They are queued in the Executions list", "They do not run; the cursor lets the next run catch up", "n8n refuses to start until they run"],
        answer: 2,
        why: "Missed schedule ticks are not replayed, so catch-up depends on your cursor query.",
      },
      {
        q: "Which is a good reason to choose polling over a webhook?",
        options: ["It is always faster", "The source cannot call a public URL you own", "It needs no storage", "It never produces duplicates"],
        answer: 1,
        why: "Polling works when the source has no webhooks or cannot reach your n8n.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Set a Schedule Trigger to run every 5 minutes and set the workflow time zone to Europe/Berlin. Show both settings.",
        hint: "Trigger Interval is on the node. Timezone is under workflow Settings.",
        solution: "Schedule Trigger: Trigger Interval = Minutes, every 5.\nWorkflow Settings: Timezone = Europe/Berlin.\nEvidence: the Executions list shows a run every 5 minutes after activation, with times in that zone.\nCleanup: deactivate the workflow.",
      },
      {
        level: "medium",
        task: "Add a data table with one cursor row. Read it at the start, filter new items, and update it at the end.",
        hint: "Use Data table Get, a Code or Filter node, then Data table Update after processing.",
        solution: "Schedule -> Data table: Get row key=cursor\n-> HTTP Request: items after cursor\n-> Code: keep id > cursor, compute newCursor\n-> (process items)\n-> Data table: Update row key=cursor, lastId=newCursor.\nEvidence: second run with no new items processes zero.",
      },
      {
        level: "hard",
        task: "Prove catch-up and duplicate safety. Stop the workflow for two intervals, then add a deliberate failure after processing item 2 and rerun.",
        hint: "Keep a processed table keyed by item ID so a rerun skips item 1 and 2.",
        solution: "Setup: source items 1-7, processed table empty.\nRun with a forced error after item 2 (save cursor not reached).\nRerun: processed table lookup skips 1-2, handles 3-7, saves cursor 7.\nEvidence: processed table has IDs 1-7 once each.\nCleanup: delete rows and reset cursor to 0.",
      },
    ],
    faq: [
      { q: "How often should I poll?", a: "As rarely as your business allows, and never faster than the source's rate limit. Ten to sixty minutes suits many back-office jobs." },
      { q: "What is the difference between a cursor and a processed key?", a: "A cursor is one marker of progress. A processed key is a record of each item already handled, which also protects against reordering." },
      { q: "Why did my schedule run at the wrong hour?", a: "The workflow or instance time zone differs from the one you expected. Set it in workflow Settings." },
      { q: "Can I store the cursor in workflow static data?", a: "It can work in production runs, but a data table or database is easier to inspect and reset, so prefer that for learning." },
    ],
  },
};

export default extra;
